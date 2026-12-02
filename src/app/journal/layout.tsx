import { Source_Serif_4 } from "next/font/google";
import styles from "./journal.module.css";

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-journal-serif",
  display: "swap",
});

export default function JournalLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${sourceSerif.variable} ${styles.theme}`}>{children}</div>;
}
