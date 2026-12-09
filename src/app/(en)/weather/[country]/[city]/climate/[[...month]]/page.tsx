import { CityPage, cityMetadata } from "@/views/city/CityPage";
import { climateViewSegments } from "@/lib/routes";

/**
 * Climate pages (`…/climate` and `…/climate/<month>`). The static `climate`
 * segment takes them out of the hourly `[[...view]]` route: their normals only
 * change with a deployment, so each page is rendered on first request and then
 * served from the cache without time-based revalidation (and without an ISR
 * write on every later visit).
 */
export const revalidate = false;

export function generateStaticParams() {
  return [];
}

type Params = { country: string; city: string; month?: string[] };
type Props = { params: Promise<Params> };

function cityParams({ country, city, month }: Params) {
  return { country, city, view: climateViewSegments("en", month) };
}

export async function generateMetadata({ params }: Props) {
  return cityMetadata("en", cityParams(await params));
}

export default async function Page({ params }: Props) {
  return <CityPage locale="en" params={cityParams(await params)} />;
}
