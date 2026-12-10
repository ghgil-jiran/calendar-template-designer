import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { calendarBuildVersions } from './calendar-build-versions.mjs';

if(process.env.VERCEL_ENV){
  const root=fileURLToPath(new URL('../',import.meta.url));
  const versions=await calendarBuildVersions(root);
  await writeFile(resolve(root,'apps/customer-workspace/public/calendar-versions.json'),JSON.stringify(versions,null,2)+'\n');
  console.log('CALENDAR_BUILD_VERSIONS '+versions.label);
}
