export const sonyShutterId = 'sony-shutter';
export const sonyShutterPreview = `/preview/${sonyShutterId}/`;

export function pagePath(pathname) {
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}
