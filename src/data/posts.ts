import { bmeSections } from './bme-innovation';
import { scudemSections } from './scudem';

/*
 * All blog posts live here (the long stories are in scudem.ts and bme-innovation.ts). To write a post, fill in the `text` fields.
 * Leave a blank line inside the backticks to start a new paragraph.
 *
 * Photos live in public/images/blog/<slug>/. Overwrite cover.jpg, 1.jpg, 2.jpg...
 * with your own file of the same name and the page picks it up.
 * To add a section, copy one { heading, text, image } entry. `image` and `caption` are optional.
 *
 * For a bilingual post, write { en: `...`, vi: `...` } instead of plain text and set `bilingual: true`.
 */
export type Lang = 'en' | 'vi';
export type Text = string | Record<Lang, string>;

export interface EquationTerm {
  /** MathML for this part of the equation */
  math: string;
  /** Terms with a name are coloured and explained under the equation */
  name?: Text;
  meaning?: Text;
}

/** Diagram of a neural network: parallel branches, then shared layers */
export interface Network {
  branches: { name: string; meaning: string }[];
  /** Number of filters in each convolution layer; the bars grow with it */
  filters: number[];
  ending: string[];
}

export interface PostSection {
  heading: Text;
  text: Text;
  image?: string;
  caption?: Text;
  equation?: EquationTerm[];
  figures?: { file: string; caption: Text }[];
  video?: { youtubeId: string; thumbnail: string; title: string };
  links?: { href: string; label: Text }[];
  network?: Network;
  /** Shows the playable monkey model */
  simulation?: boolean;
}

export interface Post {
  slug: string;
  kind: 'competition' | 'research';
  title: string;
  event: string;
  year: string;
  result?: string;
  summary: Text;
  coverAlt: string;
  /** Square covers (posters) sit beside the title instead of being cropped wide */
  squareCover?: boolean;
  /** Long stories: one narrow centred frame for text and pictures */
  story?: boolean;
  /** Wide covers (diagrams) keep their shape on the home page, so no labels are cut off */
  wideCover?: boolean;
  bilingual?: boolean;
  sections: PostSection[];
}

export const posts: Post[] = [
  {
    slug: 'scudem',
    kind: 'competition',
    title: 'When monkeys lie about food',
    event: 'SCUDEM',
    year: '2026',
    result: 'Meritorious Winner',
    summary: {
      en: 'How three PiMA friends used differential equations to model two monkeys, a forest and a few false messages.',
      vi: 'Ba người bạn từ PiMA dùng phương trình vi phân để mô hình hóa hai con khỉ, một khu rừng và vài lời nói dối.',
    },
    coverAlt: 'SCUDEM 2026 poster: Meritorious award for Nguyen Ngoc Quynh Thi, Doan Cong Loc and Dang Nguyen Gia Huy',
    squareCover: true,
    story: true,
    sections: scudemSections,
  },
  {
    slug: 'bme-innovation',
    kind: 'competition',
    title: 'Hearing disease in lung sounds',
    event: 'BME Innovation Competition',
    year: '2025',
    result: "Sponsor's Special Award, ITR Vietnam",
    summary: 'Combining several AI-based sound processing methods to detect respiratory diseases. Held by International University.',
    coverAlt: 'The five members of Lung Rizzler beside the ITR banner, holding the ITR Vietnam award certificate',
    story: true,
    sections: bmeSections,
  },
  {
    slug: 'smart-glasses',
    kind: 'competition',
    title: 'Glasses that read aloud',
    event: 'Intel Vietnam STEM Summer Camp',
    year: '2025',
    result: 'Second Prize',
    summary: 'A reading-assistance device for visually impaired people, built at the University of Technology, VNU-HCM.',
    coverAlt: 'The team at the Intel Vietnam STEM Summer Camp, one member wearing the smart glasses',
    sections: [
      { heading: 'The challenge', text: ``, image: '1.jpg', caption: '' },
      { heading: 'How we worked', text: ``, image: '2.jpg', caption: '' },
      { heading: 'What I took away', text: ``, image: '3.jpg', caption: '' },
    ],
  },
  {
    slug: 'gans',
    kind: 'research',
    title: 'The mathematics behind GANs',
    event: 'PiMA Applied Mathematics Summer Camp',
    year: '2025',
    summary: 'A study of the principles of Generative Adversarial Networks, applied to image generation at the University of Science, VNU-HCM.',
    coverAlt: 'The GAN project group at PiMA 2025',
    sections: [
      { heading: 'The question', text: ``, image: '1.jpg', caption: '' },
      { heading: 'The mathematics', text: ``, image: '2.jpg', caption: '' },
      { heading: 'What I took away', text: ``, image: '3.jpg', caption: '' },
    ],
  },
  {
    slug: 'diabetic-retinopathy',
    kind: 'research',
    title: 'AI for diagnosing diabetic retinopathy',
    event: 'Summer internship, University of Science',
    year: '2023 - 2024',
    summary: 'An internship research project on applying artificial intelligence to diabetic eye disease, presented at the university.',
    coverAlt: 'Diagram of the Vision Transformer architecture',
    wideCover: true,
    sections: [
      { heading: 'The question', text: ``, image: '1.jpg', caption: '' },
      { heading: 'The method', text: ``, image: '2.jpg', caption: '' },
      { heading: 'What I took away', text: ``, image: '3.jpg', caption: '' },
    ],
  },
];

export const inLang = (text: Text, lang: Lang) => (typeof text === 'string' ? text : text[lang]);

export const image = (path: string) => `${process.env.PUBLIC_URL}/images/${path}`;
export const postImage = (slug: string, file: string) => image(`blog/${slug}/${file}`);
