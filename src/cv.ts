import type { Text } from './i18n';
import type { Shape } from './scene/paper/shapes';

export interface Row {
  name: Text;
  detail: Text;
  /** Spelled the same in both languages. */
  city?: string;
  when: Text;
  href: string;
  /** What the paper folds into in the picture while this row is pointed at. */
  shape?: Shape;
}

export const achievements: Row[] = [
  {
    name: { en: 'IVADO challenge', fr: 'Défi IVADO' },
    detail: { en: 'First at PolyAI’s CodeML hackathon, alone against 23 teams of four.', fr: 'Premier au hackathon CodeML de PolyAI, seul contre 23 équipes de 4.' },
    when: { en: '2026', fr: '2026' },
    href: '/journey/#ivado', shape: 'trophy',
  },
  {
    name: { en: 'CGI challenge', fr: 'Défi CGI' },
    detail: { en: 'Second at my first CodeML hackathon.', fr: 'Deuxième place à mon premier hackathon CodeML.' },
    when: { en: '2022', fr: '2022' },
    href: '/journey/#ivado', shape: 'trophy',
  },
];
export const education: Row[] = [
  {
    name: { en: 'Concordia University', fr: 'Université Concordia' },
    detail: { en: 'B.Eng. in Software Engineering', fr: 'Baccalauréat en génie logiciel' },
    city: 'Montréal',
    when: { en: 'Sept 2022 to 2028', fr: 'De sept. 2022 à 2028' },
    href: '/journey/#concordia', shape: 'cap',
  },
  {
    name: { en: 'HEC Montréal', fr: 'HEC Montréal' },
    detail: { en: 'Certificate in Entrepreneurship and Innovation', fr: 'Certificat en entrepreneuriat et innovation' },
    city: 'Montréal',
    when: { en: 'From Jan 2027', fr: 'Dès janv. 2027' },
    href: '/journey/#hec', shape: 'cap',
  },
];
export const work: Row[] = [
  {
    name: { en: 'Genetec', fr: 'Genetec' },
    detail: { en: 'Software Developer, Cloud Security Specialist', fr: 'Développement logiciel, spécialiste en sécurité infonuagique' },
    city: 'Montréal',
    when: { en: 'Jan to Apr 2027', fr: 'De janv. à avr. 2027' },
    href: '/journey/#genetec', shape: 'lock',
  },
  {
    name: { en: 'Mira AI', fr: 'Mira AI' },
    detail: { en: 'AI Engineering Intern', fr: 'Stagiaire en ingénierie de l’IA' },
    city: 'Montréal',
    when: { en: 'Sept to Dec 2026', fr: 'De sept. à déc. 2026' },
    href: '/journey/#mira-ai', shape: 'envelope',
  },
  {
    name: { en: 'Concordia University', fr: 'Université Concordia' },
    detail: { en: 'Undergraduate Research Assistant', fr: 'Auxiliaire de recherche au premier cycle' },
    city: 'Montréal',
    when: { en: 'Since May 2023', fr: 'Depuis mai 2023' },
    href: '/journey/#concordia', shape: 'network',
  },
  {
    name: { en: 'Space Concordia', fr: 'Space Concordia' },
    detail: { en: 'Software Developer', fr: 'Développement logiciel' },
    city: 'Montréal',
    when: { en: 'Sept 2022 to Dec 2025', fr: 'De sept. 2022 à déc. 2025' },
    href: '/journey/#space-concordia', shape: 'rocket',
  },
];
/** The projects that have a paper object instead of a screenshot. */
export const folded: Record<string, Shape> = { thrustoptima: 'rocket' };
