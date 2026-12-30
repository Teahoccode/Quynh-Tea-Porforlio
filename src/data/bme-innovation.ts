import type { PostSection } from './posts';

/*
 * The BME Innovation story. Photos to replace: 1.jpg (late nights), 2.jpg (award day), 3.jpg (the team),
 * all in public/images/blog/bme-innovation/. Write a `caption` to show a line under a photo.
 */
export const bmeSections: PostSection[] = [
  {
    heading: 'Where AI began for me',
    text: `It has been a while, but this was one of the competitions that first led me to AI and to natural language processing (NLP). Five of us from the High School for the Gifted formed a team called Lung Rizzler and entered the 2025 BME Innovation Competition.

Our question was whether a computer could hear illness in a person's breathing. Asthma, COPD and pneumonia affect millions of people, and the usual ways of diagnosing them are expensive and slow. We wanted to see how much a recording of the lungs could tell.`,
  },
  {
    heading: 'Turning sound into pictures',
    text: `Working on this, I realized how closely NLP and computer vision are related. To recognize a sound, we first turned it into a picture, and then let a neural network look at that picture.

A wheeze leaves long, smooth streaks. A crackle leaves short, sudden marks. Once the sound becomes an image, the difference is something you can see.`,
    figures: [
      {
        file: 'mfcc.png',
        caption: 'Three lung sounds as MFCC pictures: a wheeze, a crackle and normal breathing. Figure from Jung et al., Diagnostics 2021, 11(4), 732 (CC BY 4.0), recolored for this page.',
      },
    ],
  },
  {
    heading: 'Three pictures, one answer',
    text: `We did not start from a blank page. We took code that other people had shared online, then changed it and tested it, over and over.

Our model looks at every recording in three different ways. Each picture goes through its own four convolution layers. The three results are then joined, and the last layers choose one of six classes: healthy, or one of five lung conditions.`,
    network: {
      branches: [
        { name: 'MFCC', meaning: 'The shape of the sound, close to how the human ear hears it' },
        { name: 'Wavelet', meaning: 'Short, sudden changes, and when they happen' },
        { name: 'Mel spectrogram', meaning: 'How strong each pitch is over time' },
      ],
      filters: [32, 64, 96, 128],
      ending: ['Join all three', '50 neurons', '25 neurons', '6 classes'],
    },
  },
  {
    heading: 'What we got',
    text: `On the Respiratory Sound Database from Kaggle, our model reached 95.8% accuracy. Our changes had raised it by three to four percentage points, which was fairly high next to other results on the same data. On a second dataset, made for detecting asthma, it reached about 90%.`,
    figures: [
      { file: 'accuracy.png', caption: 'Accuracy over 40 rounds of training, redrawn from our notebook.' },
      { file: 'confusion.png', caption: 'The model\'s answers for 1,716 test clips. Most of them are COPD, so the overall score leans on that class. Smaller classes such as URTI (upper respiratory infection) were harder.' },
    ],
  },
  {
    heading: 'Awake until two',
    text: `I coded until my laptop was worn out. Many nights I was still up at one or two in the morning.

My laptop was a lightweight ASUS, and it could not run the code very often. So I kept going back to Kaggle and trained the model there, again and again.`,
    image: '1.jpg',
    caption: '',
  },
  {
    heading: 'The award, and the honest part',
    text: `We were hoping for first prize. We won the sponsor's award from ITR Vietnam instead, which was equivalent to first prize. I was so happy.

ITR even invited us to their office to talk further. Then there was an earthquake around that time, and everyone was evacuated.

I also remember how frank the company's founder was with me. He said that if he had been there, he would not have given our team the award. I can laugh about it now, but it showed me that I was not good enough yet and still had a lot to improve.`,
    image: '2.jpg',
    caption: '',
  },
  {
    heading: 'Looking back',
    text: `Looking back, it was a long journey of growing up. I learned a lot from this competition, and most of it was about people.

I did less research afterwards, because I had university entrance exams to prepare for. I still remember those days very fondly.`,
    image: '3.jpg',
    caption: '',
  },
  {
    heading: 'See the full work',
    text: `Our poster, the code for both datasets and the proposal we submitted.`,
    image: 'poster.jpg',
    caption: 'Our competition poster, team B-AI-01',
    links: [
      { href: `${process.env.PUBLIC_URL}/images/blog/bme-innovation/poster.jpg`, label: 'Open the poster' },
      { href: 'https://drive.google.com/file/d/1Q8S8-RmlQvowJl0SkuibaZI1JCT1xVED/view?usp=sharing', label: 'Model, dataset 1' },
      { href: 'https://drive.google.com/file/d/152xF6nCnCCw2QA1gBrhqLgoQr8or4bTW/view?usp=sharing', label: 'Model, dataset 2' },
      { href: `${process.env.PUBLIC_URL}/files/bme-innovation-proposal.pdf`, label: 'Read the proposal' },
    ],
  },
];
