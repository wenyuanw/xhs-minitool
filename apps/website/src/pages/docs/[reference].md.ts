import type { APIRoute } from 'astro';
import { references } from '../../data/guide';

export function getStaticPaths() {
  return Object.entries(references).map(([reference, markdown]) => ({
    params: { reference }, props: { markdown },
  }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(props.markdown, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
