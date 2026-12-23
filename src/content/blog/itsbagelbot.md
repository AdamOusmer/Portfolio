---
title: "The Everything Bagel"
description: "Over-engineering a Twitch Bot"
clouds: emblem
coverAlt: "The ItsBagelBot logo, a green bagel cut in two, above a lake at sunset"
pubDate: 2026-12-22T00:00:00-05:00
---

It all started with a ridiculously simple request. A friend of mine wanted a way to handle Spotify song requests
directly through their Twitch chat.

About three years ago, I found myself running four different bots simultaneously on a single Twitch channel just to
cover all the features I wanted. One for alerts, one for custom commands, one for moderation, another for song requests.
Each had its own dashboard, its own quirks, and its own way of randomly going offline at the worst possible moment,
usually mid-stream. I remember thinking: *"There has to be a better way."*

So I did what any reasonable software engineering student would do. I decided to build my own Twitch bot.

And then I *kept building*.

## 1. Introduction

Initially, I had made my own little [Python script](https://github.com/AdamOusmer/twitchtify) to handle Spotify song
requests. A simple CLI system with a little `.env` file. Nothing fancy, nothing extraordinary, but it was working. Just
a little IRC connection with the TwitchIO library. The fuzzy search was not great, but it was working 90% of the time.

I was happy with it.

When my friend asked me for it, I simply reused it, installed my dependencies, started the script... To my surprise,
nothing was working. The issue was that the dependencies I had used were deprecated, and TwitchIO had moved away from
IRC toward Helix. Someone might say: "Just reinstall the latest version with IRC support."

But I wasn't happy with it anymore.

I had been studying software engineering for years. I was reaching the end of my studies. I had more knowledge of
hosting and had always planned to make my own Twitch bot for my own channel. This was the perfect occasion to build
something fun that everyone could use.

So... I did.

## 2. The Monolithic Spaghetti

We were in November. A month before finals. It is a really busy time to code anything with multi-tenancy. However, I was
determined to have a better and more unique project in my portfolio, in addition to the independent research and the
work done with Space Concordia.

To be able to focus properly on my examinations, I leveraged AI to help me code and build the bot. I did some research,
had a general idea of how it should work, and planned on leveraging my old scripts. I delegated the code and the
architecture to an AI. The boost in productivity was amazing. It was iterating so fast, had my WebSockets working
properly, and had my fuzzy search done in minutes. Commands and modules were built in a single night.

But I started building for a single user.

The AI had the task of building for a single user. I thought that starting with one channel and then allowing other
people to join once the bot was fully ready would make it easier and faster.

How wrong I was.

Everything was terminal-based and built around one user. The AI produced code that was so tightly coupled that a single
change in one file cascaded into changes in seven others. Everywhere in the code, from the consumers to the base
modules, everything needed everything else in a specific way. I was not using any design patterns, and the AI didn't
even have access to the project, meaning that I was pasting files one by one into the browser, killing the agent's
context.

## 3. The Distributed Takeoff

I quickly realized that trying to scale this tightly coupled, terminal-bound Python monolith into a multi-tenant
platform was a recipe for disaster. The AI had done exactly what I asked, but without the wider context of my
architectural goals, it built a house of cards. I needed a system where a failure in one module wouldn't bring down the
entire stream. I needed true decoupling.

So, I threw out the monolithic design and started from scratch.

The first major tradeoff was leaving Python behind. While Python is fantastic for quick scripts and prototypes, its
Global Interpreter Lock (GIL) quickly became a massive roadblock. Because the GIL prevents multiple native threads from
executing Python bytecodes simultaneously, handling highly concurrent, real-time Twitch chat events effectively meant
being bottlenecked by a single CPU core. Trying to hack around it with multiprocessing was exactly the kind of overhead
I wanted to avoid.

I looked into the alternatives. While experimental no-GIL Python builds (like those available via `uv`) exist, they just
aren't stable enough yet to handle this kind of high-throughput production load. Another option was brute-forcing
horizontal scalability, using KEDA to dynamically spin up new pods to balance the load and bypass the GIL entirely. The
problem? Python's startup time is simply too slow. When a massive raid hits a Twitch channel, you can't afford sluggish
cold starts; you need a system that can react instantly.

Beyond the language-level constraints, the framework itself was fighting me. I had originally built on top of TwitchIO,
which was fine for a simple script but proved fatal for a resilient platform. It heavily abstracted the network layer,
meaning it didn't give me direct access to the websockets. Worse, it lacked proper `session_reconnect` logic and offered
absolutely no way to reliably check the actual status of the socket. If a connection silently dropped, the bot just sat
there, completely in the dark.

So I split the work between two languages and put a message bus in the middle.

**Go runs the services.** It handles a lot of work at once without needing much memory, and a new copy starts quickly.
That is what makes scaling with KEDA reasonable this time.

**Elixir holds the connection to Twitch.** It runs on the Erlang virtual machine, which was built for telephone
networks, so long-lived connections are exactly what it is good at. Every websocket is its own small supervised process.
If one crashes, its supervisor starts another. And this time I own the socket, `session_reconnect` included.

**NATS carries everything in between.** Services never call each other directly. They publish a message, or they ask a
question on the bus and wait for the answer.

A chat message now makes a short trip. Ingress receives it from Twitch and puts it on the bus. Sesame, the engine, reads
it and decides what to do (yes, like the seeds). Outgress sends the reply back to Twitch. I can update any of the three
without touching the other two.

The data is split the same way. Users, commands, modules, loyalty points: each has one owner with its own MySQL schema,
and no other service is allowed to read its tables. If you want something, you ask the owner. Asking several owners for
every chat message would be slow, so another service, the projector, keeps a ready-to-read copy in Valkey.

My decision log dates the rewrite to December 25, 2025. That tells you how my Christmas went.

## 4. Infrastructure & Cluster Topology

My first cluster was a single machine: one k3s node on Oracle Cloud, set up in May. Before the new bot could answer its
first message, that machine was already running an API gateway, a service mesh, intrusion detection and a monitoring
stack. I had built the airport before the plane.

Today there are four machines. A small ARM node runs the Kubernetes control plane, and three Intel workers run the bot.
The parts a stream depends on (ingress, Sesame, outgress, NATS and Valkey) each have three copies, spread across the
workers. The goal is simple: I should be able to lose a worker in the middle of a stream without losing the bot. When
messages start to pile up, KEDA adds more copies of Sesame and outgress.

Releases go through Git. A release builds the images and writes their exact versions in the repository, then Flux makes
the cluster match. Rolling back is just another commit.

Not every improvement was an addition. I had installed Linkerd, a service mesh, to encrypt the traffic between my
services. By July, NATS was encrypting its own traffic and the machines were already talking over an encrypted private
network. The mesh was one more proxy to run and upgrade, protecting things that were already protected. So I removed it.

## 5. When Every Check Is Green

Remember the TwitchIO bot, sitting there in the dark after a dropped connection? In July, I built a much more expensive
version of the same bug.

Twitch splits its events across several websockets, called shards. During a routine deploy, two copies of the same shard
were alive for a moment. Twitch sends events to whichever copy connected last. My code kept the other one.

Nothing crashed. The socket I kept was open and still receiving its keepalives, so every check I had was green. But two
shards were silently dropping everything Twitch sent them, and it lasted more than 90 minutes.

The mistake was asking my own service if it was healthy. Only Twitch knew the answer. Now ingress asks Twitch for the
state of every shard, every 15 seconds, and replaces the ones that are not working.

In August, I did it to myself again. I wanted every service to present a certificate before talking to Valkey, and I had
planned it carefully in two steps: first give everyone a certificate, then start requiring it. Two commits, in the right
order, in one pull request.

Then I squashed the pull request when I merged it. Two careful steps became one deploy, and Valkey started refusing
services that had not received their certificate yet. Gossip, the service that talks to Spotify and the other external
APIs, crashed in a loop and took the chat commands down with it. So much for decoupling.

I reverted the second step and turned it on later, once every service had its certificate. If two changes have to happen
in order, they need to be two deploys.

## 6. What's Next & Lessons Learned

**Build for many users from the first day.** Starting with one channel felt faster. It is the decision that cost me the
whole first version.

**Don't delegate the architecture.** The AI was fast, and the code it wrote did what I asked. The problem was that I had
also let it choose the shape of the project, and it could not see where I was going. That part was my job.

**Splitting a system does not remove its problems.** It trades them. I no longer edit seven files to change one, but I
now have to think about messages that arrive twice, copies of data that are slightly old, and services that start in the
wrong order. For one channel, the little Python script was the right answer.

**Rewrites are not always progress.** The dashboard started in Go, moved to SvelteKit, and is now back in Go with Svelte
pages. I learned a lot. I also wrote it three times.

As for what's next, moderation is the big one. I built an engine for it, then took it out of the bot, and I want it to
come back as its own service. There is also a desktop app. For now, it has a very nice sign-in screen, and nothing
behind it.

## 7. Conclusion

ItsBagelBot came out of beta in December 2026, thirteen months after the first commit.

![The ItsBagelBot home page, with three small characters standing under northern lights](../../assets/home/itsbagelbot.webp)

Alerts, custom commands and song requests now live in one place, with one dashboard. Of the four bots I was running, only
the moderation one still has a reason to exist, and I'm working on it.

Did a Twitch bot need two languages, a message bus and a Kubernetes cluster? No. A friend asked me for song requests, and
a script would have done the job. But I wanted to learn how to build a system like this one, and no course would have
given me a real outage to fix.

If you stream, you can add it to your channel at [itsbagelbot.com](https://itsbagelbot.com). If you would rather read the
code, it is [on GitHub](https://github.com/AdamOusmer/ItsBagelBot).

And yes, it does song requests.
