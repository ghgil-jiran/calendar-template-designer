import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import type {Metadata} from 'next';
import '@fontsource/noto-sans-kr/400.css';
import '@fontsource/noto-sans-kr/600.css';
import '@fontsource/noto-sans-kr/700.css';
import './globals.css';
export const metadata: Metadata = {title: '우리학교달력 · 신규 서비스 검토', description: '디자인을 고르고 학교 자료를 넣어 만드는 학사달력', robots: {index: false, follow: false}};
export default async function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  const versions = process.env.VERCEL_ENV
    ? JSON.parse(await readFile(resolve(process.cwd(),'public/calendar-versions.json'),'utf8'))
    : null;
  return <html lang="ko"><body>{children}{versions && <footer><small><a href="/calendar-versions.json">{versions.label}</a></small></footer>}</body></html>;
}
