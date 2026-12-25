export type Lang = "mn" | "en";

export const DISTANCES = [50, 21, 5] as const;

export const COPY = {
  mn: {
    name: "Мөсөн Хүн 50",
    motto: "Хүйтэн харгуй",
    place: "Хөвсгөл нуур",
    date: "2027 оны 2-р сарын 27",
    distances: "Гүйлтийн зай",
    km: "км",
    hint: "Гүйгчийг барьж чирээрэй",
    title: "Хүлээлгийн жагсаалтад нэгдээрэй",
    text: "Хөвсгөл нуурын өвлийн гүйлт. И-мэйлээ үлдээвэл бүртгэл нээгдэхэд хамгийн түрүүнд чамд мэдэгдэнэ.",
    email: "И-мэйл хаяг",
    button: "Нэгдэх",
    sending: "Илгээж байна",
    note: 'Зөвхөн "Мөсөн Хүн 50"-ийн мэдээ илгээнэ. Хаягаа устгуулах бол',
    doneTitle: "Чи жагсаалтад нэгдлээ",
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
    name: "Moson Hun 50",
    motto: "The Cold Way",
    place: "Khuvsgul Lake",
    date: "27 February 2027",
    distances: "Race distances",
    km: "km",
    hint: "Grab the runner and drag",
    title: "Join our waitlist",
    text: "A winter run at Khuvsgul Lake. Leave your email and you will hear first when registration opens.",
    email: "Email address",
    button: "Join waitlist",
    sending: "Joining",
    note: 'Only "Moson Hun 50" news. To have your email removed, write to',
    doneTitle: "You are on the waitlist",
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
