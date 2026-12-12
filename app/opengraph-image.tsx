import { ogContentType, ogSize, siteCard } from "@/lib/og";

export const alt = "diemx-lettery: хэлж амжаагүй үгээ шинэ жилийн захиа болго";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return siteCard();
}
