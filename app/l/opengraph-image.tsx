import { letterCard, ogContentType, ogSize } from "@/lib/og";

// Shared by every /l/<id> link: the server cannot read a letter, so the card never names anyone.
export const alt = "Чамд шинэ оны захиа ирлээ";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return letterCard();
}
