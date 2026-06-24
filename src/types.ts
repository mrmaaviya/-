export interface Article {
  id: string;
  title: string;
  titleUrdu: string;
  category: string;
  categoryUrdu: string;
  excerpt: string;
  content: string;
  arabic?: string;
  benefits?: string;
  date: string;
  author: string;
  readTime: string;
  views: number;
}

export interface Message {
  id: string;
  text: string;
  sender: "user" | "advisor";
  timestamp: Date;
}
