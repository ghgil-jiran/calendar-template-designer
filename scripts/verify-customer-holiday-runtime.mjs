import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const output = new URL('../apps/customer-workspace/public/generated/page-runtime/', import.meta.url);
const read = name => readFile(new URL(name, output), 'utf8');
const manifest = JSON.parse(await read('manifest.json'));
const dependency = 'shared-screen-mini-calendar.js';
assert.ok(manifest.scripts.indexOf(dependency) >= 0);
assert.ok(manifest.scripts.indexOf(dependency) < manifest.scripts.indexOf('runtime.js'));
assert.match(await read('runtime.js'), /ACDLSharedMiniCalendar\.calendarHolidayItems\(date,/);

const sandbox = {};
runInNewContext(await read(dependency), sandbox);
const calendar = sandbox.ACDLSharedMiniCalendar;

for (const [date, input, expected] of [
  ['2027-01-01', '1월1일', '신정'],
  ['2027-02-07', '설날', '설날'],
  ['2027-09-15', '추석', '추석'],
  ['2027-12-25', '기독탄신일', '성탄절'],
  ['2027-12-27', '대체공휴일(기독탄신일)', '대체공휴일(성탄절)']
]) {
  const holidays = calendar.calendarHolidayItems(date, [{ date, name: input, isHoliday: true }]);
  assert.deepEqual(Array.from(holidays, holiday => holiday.name), [expected], date);
  assert.ok(holidays[0].isHoliday, date);
}
console.log('UE generated runtime: verified five holiday labels');
