---
name: ItsBagelBot
nameFr: ItsBagelBot
title: ItsBagelBot
titleFr: ItsBagelBot
from: 2025-10
until: now
shape: bagel
links:
  - label: Website
    labelFr: Site web
    href: https://itsbagelbot.com
  - label: GitHub
    labelFr: GitHub
    href: https://github.com/AdamOusmer/ItsBagelBot
  - label: How I built it
    labelFr: Comment je l’ai construit
    href: /blog/itsbagelbot/
textFr:
  - Au départ, il fallait un système de demandes de chansons pour le chat Twitch de quelqu’un que je connais. C’est devenu un bot, puis la plateforme qui le fait fonctionner.
  - Elixir écoute le chat, et des services Go font le travail. Ils fonctionnent sur un cluster Kubernetes à quatre serveurs que je gère.
---

A friend asked me for song requests in their Twitch chat. It grew into a bot, and the platform that runs it.

Elixir listens to the chat, and Go services do the work. They run on a four-node Kubernetes cluster that I manage.
