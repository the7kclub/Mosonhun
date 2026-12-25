export type Lang = "mn" | "en";

export const DISTANCES = [50, 21, 5] as const;
export type Distance = (typeof DISTANCES)[number];

export const COPY = {
  mn: {
    name: "Мөсөн хүн",
    place: "Хөвсгөл нуур",
    date: "2027 оны 2-р сарын 27",
    pick: "Зайгаа сонгоорой",
    km: "км",
    hint: "Мөсөн дээр дараарай",
    title: "Гэрлээ асаа",
    text: "Бүртгэл нээгдэхэд хамгийн түрүүнд чамд хэлье. И-мэйл бүр нууран дээр нэг гэрэл болж асна.",
    email: "И-мэйл хаяг",
    button: "Асаах",
    sending: "Асааж байна",
    note: "Зөвхөн Мөсөн хүний мэдээ илгээнэ. Хаягаа устгуулах бол",
    doneTitle: "Чиний гэрэл аслаа",
    doneText: (n: number) => `Нууран дээр одоо ${n} гэрэл асаж байна. Бүртгэл нээгдэхэд чам руу бичнэ.`,
    share: "Найздаа илгээх",
    copied: "Холбоосыг хуулсан",
    soundOn: "Дуу нээх",
    soundOff: "Дуу хаах",
    errors: {
      email: "И-мэйл хаягаа шалгаарай.",
      busy: "Түр хүлээгээд дахин оролдоорой.",
      failed: "Илгээж чадсангүй. Дахин оролдоорой.",
    },
  },
  en: {
    name: "Moson Hun",
    place: "Khuvsgul Lake",
    date: "27 February 2027",
    pick: "Pick your distance",
    km: "km",
    hint: "Tap the ice",
    title: "Light your lamp",
    text: "You will hear first when registration opens. Every email becomes one light on the lake.",
    email: "Email address",
    button: "Light it",
    sending: "Lighting",
    note: "Only Moson Hun news. To have your email removed, write to",
    doneTitle: "Your lamp is lit",
    doneText: (n: number) =>
      `${n === 1 ? "There is now 1 light" : `There are now ${n} lights`} on the lake. We will write when registration opens.`,
    share: "Send to a friend",
    copied: "Link copied",
    soundOn: "Sound on",
    soundOff: "Sound off",
    errors: {
      email: "Check your email address.",
      busy: "Wait a moment and try again.",
      failed: "That did not send. Try again.",
    },
  },
} as const;
