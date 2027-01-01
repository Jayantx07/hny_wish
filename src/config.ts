export type MonthId =
  | 'january'
  | 'february'
  | 'march'
  | 'april'
  | 'may'
  | 'june'
  | 'july'
  | 'august'
  | 'september'
  | 'october'
  | 'november'
  | 'december';

export interface MonthMemory {
  id: MonthId;
  index: number;
  label: string;
  shortLabel: string;
  caption: string;
  note: string;
  palette: [string, string, string, string];
  fallbackArt:
    | 'frost-rose'
    | 'candles'
    | 'cherry'
    | 'morning-lily'
    | 'blush-peony'
    | 'tea-cups'
    | 'chocolates'
    | 'lantern-night'
    | 'dahlia'
    | 'butter-rose'
    | 'warm-glow'
    | 'winter-garland';
}

export type LetterBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'poem'; lines: string[] }
  | { type: 'emphasis'; text: string }
  | { type: 'italic'; lines: string[] };

export const SITE_CONFIG = {
  /** The person this garden is made for (also spelled in giant floating flowers!) */
  recipientName: 'Kashish',
  /** Displayed at the bottom of the parchment love letter */
  senderName: 'Your Jayant',
  /** Year displayed on the floating flower sculpture before midnight */
  fromYear: '2026',
  /** Year the flowers bloom into at midnight */
  toYear: '2027',
  /** Landing screen line under the arch */
  openingLine: 'Walk with me through our year',
  openingButton: 'Open the gate',
  /** Ending screen headline & subtitle */
  endingHeadline: 'Happy New Year, Kashish',
  endingSubtitle: 'Every path my heart loves has you on it.',
  /** Short hints shown smoothly during the experience */
  controlsHintDesktop:
    'WASD to walk · Move mouse to look · Click canvas for 360° look (Esc for cursor) · Shift to run · Space to jump',
  controlsHintMobile:
    'Joystick to walk (auto-follows) · Drag anywhere to look around',
  /** Full romantic New Year letter from Jayant to Kashish */
  letterTitle: 'To My Dearest Kashish',
  letterSubtitle: 'A New Year, A Thousand Wishes, And An Endless Love',
  letterSalutation: 'My dearest Kashish,',
  letterBlocks: [
    {
      type: 'paragraph',
      text: 'When I look back at every single month of the year gone by, I realise that it was never really about the dates, the seasons, or the passing of time. It was always about you. About the little moments, the endless conversations, the unexpected smiles, and all those beautiful memories that somehow became my favourite parts of living.',
    },
    {
      type: 'paragraph',
      text: 'If I could gather every beautiful moment of this year, I would gather them like little flowers, one by one, and plant them in a garden beneath the moon. I would name every flower after a memory of us, let the stars watch them bloom, and make a wish that this garden never withers, no matter how many seasons pass.',
    },
    {
      type: 'paragraph',
      text: 'Because, my love, you have this beautiful way of making even the simplest moments feel extraordinary. You make ordinary days worth remembering, familiar places feel special, and even the quietest evenings feel like something out of a beautiful dream.',
    },
    {
      type: 'poem',
      lines: [
        'If time were a garden, you would be my favourite season.',
        'If memories were stars, you would be the brightest reason.',
        'And if life were a story written across the sky,',
        'You would be the chapter I would never let pass by.',
      ],
    },
    {
      type: 'paragraph',
      text: "As we step into another year, I want you to know that I don't just wish for more beautiful moments with you. I wish for beautiful things for you. I wish for every dream you have ever held close to your heart to find its way into reality. I wish for mornings that bring you peace, afternoons filled with little victories, and nights when you can finally rest without a single worry on your mind.",
    },
    {
      type: 'paragraph',
      text: 'I hope this year is gentle with your heart. I hope it rewards your patience, celebrates your efforts, and gives you countless reasons to be proud of the person you are becoming. And whenever life feels a little too heavy, I hope you never forget how incredibly special you are.',
    },
    {
      type: 'poem',
      lines: [
        'May the stars be kinder to your dreams,',
        'May life be softer than it sometimes seems.',
        'May every road that you choose to take,',
        'Lead you to the happiness you deserve to embrace.',
      ],
    },
    {
      type: 'paragraph',
      text: "And as for us, my darling, I don't know what every page of the coming year holds, but I know what I wish to find in every chapter. You. Not just in the grand celebrations or the picture-perfect moments, but in the ordinary mornings, the silly arguments, the unexpected adventures, the quiet conversations, and all the little things that make a life worth living.",
    },
    {
      type: 'paragraph',
      text: 'I want to see us grow, not just older, but wiser, stronger, and closer. I want to celebrate your achievements, listen to your dreams, hold your hand through uncertain days, and remind you that you never have to face every storm alone. I want to keep discovering new reasons to fall in love with you, even after I have already found a thousand.',
    },
    {
      type: 'paragraph',
      text: 'And perhaps that is the most beautiful thing about loving you: even after having you in my life, I still find myself wishing to find you all over again, in every lifetime, in every version of tomorrow.',
    },
    {
      type: 'poem',
      lines: [
        'If I could make one wish at midnight,',
        "It wouldn't be for stars or skies of gold.",
        "I'd wish for a thousand more tomorrows,",
        'With your hand in mine to hold.',
      ],
    },
    {
      type: 'paragraph',
      text: "I'd wish to see your eyes light up with happiness, to hear your laughter fill the room, to watch you chase every dream that makes your heart bloom. I'd wish for countless little anniversaries, spontaneous adventures, and memories we haven't even imagined yet.",
    },
    {
      type: 'paragraph',
      text: 'And if the years ever change the world around us, I hope they never change the way we look at each other. I hope we never become too busy to appreciate the little things, too familiar to express our love, or too caught up in life to remind each other how lucky we are to have found one another.',
    },
    {
      type: 'paragraph',
      text: "I don't want our love to be something we only remember from the beginning. I want it to be something we continue creating, choosing, and celebrating with every passing year.",
    },
    {
      type: 'paragraph',
      text: 'Because you are not simply someone I want to enter a new year with. You are someone I want to share all the years with.',
    },
    {
      type: 'paragraph',
      text: "So here's to you, my beautiful girl. To your dreams, your happiness, your courage, your beautiful heart, and everything that makes you the wonderful person you are. Here's to us, to the memories we have made, to the ones waiting to be created, and to a future that I hope is as beautiful as the love we carry in our hearts.",
    },
    {
      type: 'emphasis',
      text: 'And when another year passes, and we find ourselves standing beneath another midnight sky, I hope I still get to look at you and say the same thing:',
    },
    {
      type: 'italic',
      lines: [
        'Another year has passed, the world has changed its view,',
        'But my favourite part of every year will always be you.',
      ],
    },
    {
      type: 'emphasis',
      text: 'Happy New Year, my dearest Kashish.',
    },
    {
      type: 'paragraph',
      text: 'May 2027 be as beautiful as your smile, as peaceful as your embrace, and as full of love as my heart is whenever I think of you.',
    },
    {
      type: 'paragraph',
      text: 'Thank you for being my favourite hello, my safest place, my sweetest thought, and the loveliest part of my world.',
    },
    {
      type: 'paragraph',
      text: "Here's to 2027, to all the little dreams that will become our memories, and to every beautiful year that still awaits us.",
    },
  ] as LetterBlock[],
  letterSignoffLead: 'With all the love my heart could ever hold,',
  letterClosing: 'Always and endlessly yours. ♡',
};

export const MONTH_MEMORIES: MonthMemory[] = [
  {
    id: 'january',
    index: 0,
    label: 'January',
    shortLabel: 'Jan',
    caption: 'Your golden smile lit up my entire screen',
    note: 'Wrapped in sunshine yellow with your sweet smile over a video call — even miles apart, you made the very start of the year feel warm and bright.',
    palette: ['#f8f9fc', '#dce6f5', '#b8cbe8', '#7d98c4'],
    fallbackArt: 'frost-rose',
  },
  {
    id: 'february',
    index: 1,
    label: 'February',
    shortLabel: 'Feb',
    caption: 'Head to head, my favorite place in the world',
    note: 'Standing right beside each other under warm sunlight, smiling together in the quiet happiness of simply being near you.',
    palette: ['#d93855', '#f28ca0', '#fff1f3', '#8c223c'],
    fallbackArt: 'candles',
  },
  {
    id: 'march',
    index: 2,
    label: 'March',
    shortLabel: 'Mar',
    caption: 'Curled up with plushies, pure peace and warmth',
    note: 'Eyes gently closed, cuddled into your soft panda teddy with that sweetest little smile — my favorite kind of calm.',
    palette: ['#f7b8cc', '#e86f99', '#f9eaf0', '#b99be0'],
    fallbackArt: 'cherry',
  },
  {
    id: 'april',
    index: 3,
    label: 'April',
    shortLabel: 'Apr',
    caption: 'Two of the cutest faces on one little screen',
    note: 'Resting your cheek on your hand while your fluffy bunny popped right beside you — a tiny everyday call turned into a keepsake.',
    palette: ['#faf6f0', '#9ab4e8', '#c6b1e8', '#f2d98d'],
    fallbackArt: 'morning-lily',
  },
  {
    id: 'may',
    index: 4,
    label: 'May',
    shortLabel: 'May',
    caption: 'Soft pink glow and the eyes I get lost in',
    note: 'A tiny bindi, soft blush light, and your dark gentle eyes — timeless grace that steals my breath in the quietest second.',
    palette: ['#f7b2c4', '#de437a', '#f5e4ea', '#9f2a56'],
    fallbackArt: 'blush-peony',
  },
  {
    id: 'june',
    index: 5,
    label: 'June',
    shortLabel: 'Jun',
    caption: 'Headphones on, yellow flowers, heart by your cheek',
    note: 'Playful and glowing with little daisies in your hair, making a sweet half-heart right against your smile while listening to your favorite songs.',
    palette: ['#f9d59b', '#f28d64', '#fff5e4', '#d95f59'],
    fallbackArt: 'tea-cups',
  },
  {
    id: 'july',
    index: 6,
    label: 'July',
    shortLabel: 'Jul',
    caption: 'Your gentle hand on my cheek, zero worries left',
    note: 'Out beneath the trees, you smiled softly while cupping my face as I closed my eyes — right there, pressed close to you, felt like home.',
    palette: ['#fff2cc', '#f2b866', '#e87f66', '#f7d9c4'],
    fallbackArt: 'chocolates',
  },
  {
    id: 'august',
    index: 7,
    label: 'August',
    shortLabel: 'Aug',
    caption: 'Captain Kashish, your penguin, and my biggest grin',
    note: 'Glasses, white headphones, and a proud salute beside your plush penguin while I waved from the corner — nobody turns ordinary calls into magic like you.',
    palette: ['#c96f9b', '#e89b6d', '#6d6aa8', '#f9dce8'],
    fallbackArt: 'lantern-night',
  },
  {
    id: 'september',
    index: 8,
    label: 'September',
    shortLabel: 'Sep',
    caption: 'Caught mid-story, glowing without even trying',
    note: 'That candid moment looking up smiling in the middle of one of our endless talks — effortless charm I never get tired of watching.',
    palette: ['#b58fd4', '#d97fa3', '#efe5f8', '#7d8bd4'],
    fallbackArt: 'dahlia',
  },
  {
    id: 'october',
    index: 9,
    label: 'October',
    shortLabel: 'Oct',
    caption: 'Radiant in black, stealing every heartbeat in the room',
    note: 'Poised and shimmering in that stunning black evening gown, radiating the kind of quiet confidence and beauty that leaves me speechless.',
    palette: ['#f7b87a', '#e87461', '#ffe9c6', '#c44d5c'],
    fallbackArt: 'butter-rose',
  },
  {
    id: 'november',
    index: 10,
    label: 'November',
    shortLabel: 'Nov',
    caption: 'Sunflowers in your arms, a soft kiss on your cheek',
    note: 'Holding bright yellow sunflowers and orange lilies with your eyes peacefully closed as I kissed your cheek — pure warmth in one frame.',
    palette: ['#c83e54', '#e89b72', '#f7e6d5', '#7f2440'],
    fallbackArt: 'warm-glow',
  },
  {
    id: 'december',
    index: 11,
    label: 'December',
    shortLabel: 'Dec',
    caption: 'Golden grass swaying, and the whole world faded to us',
    note: 'Sitting on the wooden rail in tall golden grass, your hand tenderly holding my face as we smiled inches apart — twelve months later, still my favorite view.',
    palette: ['#d42648', '#ffffff', '#f5c76b', '#8e1b33'],
    fallbackArt: 'winter-garland',
  },
];

export interface EmoteDef {
  key: string;
  id: 'hug' | 'kiss' | 'propose' | 'dance' | 'spin' | 'highfive' | 'wave' | 'crackers';
  label: string;
}

export const EMOTES: EmoteDef[] = [
  { key: '1', id: 'hug', label: 'Hug' },
  { key: '2', id: 'kiss', label: 'Kiss' },
  { key: '3', id: 'propose', label: 'Propose' },
  { key: '4', id: 'dance', label: 'Dance' },
  { key: '5', id: 'spin', label: 'Spin' },
  { key: '6', id: 'highfive', label: 'High five' },
  { key: '7', id: 'wave', label: 'Wave' },
  { key: '8', id: 'crackers', label: 'Crackers' },
];
