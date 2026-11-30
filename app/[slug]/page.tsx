import UniversityPage from "@/components/UniversityPage";
export function generateStaticParams() {
  return ["about","administration","academics","admissions","examinations","research","students","information-corner"].map(slug=>({slug}));
}
export default async function SectionPage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  return <UniversityPage slug={slug}/>;
}
