import KerkesaPersonale from "@/components/KerkesaPersonale";

export default async function Kerkesa({ params }: PageProps<"/kerkesa/[id]">) {
  const { id } = await params;
  return <KerkesaPersonale key={id} id={id} />;
}
