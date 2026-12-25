export type Lang = "mn" | "en";

export const DISTANCES = [50, 21, 5] as const;

// \u2060 keeps "Crew-д" on one line.
export const COPY = {
  mn: {
    name: "Мөсөн хүн",
    place: "Хөвсгөл нуур",
    date: "2027 оны 2-р сарын 27",
    distances: "Гүйлтийн зай",
    km: "км",
    hint: "Мөсөн дээр дараарай",
    title: "Moson Crew-\u2060д нэгдээрэй",
    text: "Хөвсгөл нуурын өвлийн гүйлтийн хүлээлгийн жагсаалт. И-мэйлээ үлдээвэл бүртгэл нээгдэхэд хамгийн түрүүнд чамд мэдэгдэнэ.",
    email: "И-мэйл хаяг",
    button: "Нэгдэх",
    sending: "Илгээж байна",
    note: "Зөвхөн Мөсөн хүний мэдээ илгээнэ. Хаягаа устгуулах бол",
    doneTitle: "Чи Moson Crew-\u2060д нэгдлээ",
    doneText: (n: number) => `Чиний гэрэл мөсөн дээр аслаа. Одоо нийт ${n} гэрэл асаж байна. Бүртгэл нээгдэхэд чам руу бичнэ.`,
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
    distances: "Race distances",
    km: "km",
    hint: "Tap the ice",
    title: "Join the Moson Crew",
    text: "This is the waitlist for the winter run at Khuvsgul Lake. Leave your email and you will hear first when registration opens.",
    email: "Email address",
    button: "Join waitlist",
    sending: "Joining",
    note: "Only Moson Hun news. To have your email removed, write to",
    doneTitle: "You are in the Moson Crew",
    doneText: (n: number) =>
      `Your lamp is lit in the ice${n === 1 ? ", the first one" : `, one of ${n}`}. We will write when registration opens.`,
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
