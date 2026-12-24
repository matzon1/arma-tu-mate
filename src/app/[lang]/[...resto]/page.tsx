import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.notFound.title };
}

/** Cualquier otra dirección: así el aviso sale en el idioma que corresponde. */
export default function LostPage() {
  notFound();
}
