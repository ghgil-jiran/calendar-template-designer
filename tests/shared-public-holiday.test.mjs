import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import '../apps/designer-studio/shared-screen-mini-calendar.js';

const calendar = globalThis.ACDLSharedMiniCalendar;
const studioFile = name => readFileSync(new URL('../apps/designer-studio/' + name, import.meta.url), 'utf8');
const project = {
  settings: { calendarData: {} },
  book: { calendarReference: { years: { 2027: { public_holiday: { items: [
    { date: '2027-01-01', name: '1월1일', isHoliday: true },
    { date: '2027-01-02', name: '공휴일 예시', isHoliday: true }
  ] } } } } }
};

test('monthly reference normalizes stored and missing New Year labels without changing the source', () => {
  const sandbox = { project, window: { ACDLSharedMiniCalendar: calendar, ACDLSharedCalendarAnnotations: { lunarItemsForDate: () => [] } } };
  runInNewContext(studioFile('features/calendar-rendering.js'), sandbox);
  assert.equal(sandbox.calendarReferenceForDate('2027-01-01').holidays.map(item => item.name).join(','), '신정');
  assert.equal(sandbox.calendarReferenceForDate('2028-01-01').holidays[0].isHoliday, true);
  assert.equal(project.book.calendarReference.years[2027].public_holiday.items[0].name, '1월1일');
  assert.match(studioFile('designer-studio-core.css'), /\.page \.sat \.day-block:not\(\.public-holiday\) \.day/);
});

test('mini, annual and poster calendars give dated holidays priority over ordinary Saturdays', () => {
  const january = { calendarYear: 2027, calendarMonth: 1 };
  const mini = calendar.resolveMiniCalendar({}, january);
  const options = { holidayDates: ['2027-01-02'] };
  const miniMarkup = calendar.renderMiniCalendarMarkup(mini, options);
  assert.match(miniMarkup, /class="holiday">1</);
  assert.match(miniMarkup, /class="sat holiday">2</);
  assert.match(miniMarkup, /class="sat">9</);
  assert.match(calendar.renderCellMiniCalendarMarkup(mini, options.holidayDates), /class="sun-mini">2</);
  const annual = calendar.resolveAnnualCalendar({}, january, { year: 2027, startMonth: 1 });
  const annualMarkup = calendar.renderAnnualCalendarMarkup(annual, options, { project });
  assert.match(annualMarkup, /data-date="2027-01-02" style="color:#ef3340"/);
  assert.match(annualMarkup, /data-date="2027-01-09" style="color:#4777bd"/);
  const [month] = calendar.resolvePosterMonths(annual, {}, project);
  assert.equal(month.items.filter(item => item.startDate === '2027-01-01').map(item => item.title).join(','), '신정');
  assert.ok(month.holidayDates.includes('2027-01-02'));
  assert.ok(!month.holidayDates.includes('2027-01-09'));
});

test('Christmas references and imported aliases display one 성탄절 in December', () => {
  const decemberProject = structuredClone(project);
  decemberProject.book.calendarReference.years[2027].public_holiday.items.push(
    { date: '2027-12-25', name: '기독탄신일', isHoliday: true }
  );
  decemberProject.book.events = [{ startDate: '2027-12-25', title: '기독탄신일', category: 'holiday' }];
  const sandbox = { project: decemberProject, window: { ACDLSharedMiniCalendar: calendar, ACDLSharedCalendarAnnotations: { lunarItemsForDate: () => [] } } };
  runInNewContext(studioFile('features/calendar-rendering.js'), sandbox);
  assert.equal(sandbox.calendarReferenceForDate('2027-12-25').holidays[0].name, '성탄절');
  assert.ok(sandbox.isPublicReferenceEvent(decemberProject.book.events[0]));
  assert.equal(calendar.holidayDisplayName('2027-12-24', '기독탄신일'), '기독탄신일');
  const annual = calendar.resolveAnnualCalendar({}, {}, { year: 2027, startMonth: 1 });
  const december = calendar.resolvePosterMonths(annual, {}, decemberProject).find(month => month.month === 12);
  assert.equal(december.items.filter(item => item.startDate === '2027-12-25').map(item => item.title).join(','), '성탄절');
  assert.ok(december.holidayDates.includes('2027-12-25'));
});

test('KASI festival dates keep their holiday classification while only the main day is labeled', async () => {
  await import('../apps/designer-studio/shared-screen-calendar-annotations.js');
  const annotations = globalThis.ACDLSharedCalendarAnnotations;
  const source = JSON.parse(readFileSync(new URL('../assets/sample-c/project.json', import.meta.url), 'utf8'));
  source.settings.calendarData.includeHolidays = true;
  const annual = calendar.resolveAnnualCalendar({}, {}, { year: 2027, startMonth: 1 });
  const months = calendar.resolvePosterMonths(annual, {}, source);
  const saved = source.book.calendarReference.years[2027].public_holiday.items;
  for (const [date, expected] of [
    ['2027-02-06', ''], ['2027-02-07', '설날'], ['2027-02-08', ''],
    ['2027-02-09', '대체공휴일(설날)'],
    ['2027-09-14', ''], ['2027-09-15', '추석'], ['2027-09-16', '']
  ]) {
    const items = calendar.calendarHolidayItems(date, saved.filter(item => item.date === date));
    assert.ok(items.some(item => item.isHoliday));
    assert.equal(annotations.items({ holidays: items }).holidays.join(''), expected);
    const month = months.find(month => month.month === Number(date.slice(5, 7)));
    assert.ok(month.holidayDates.includes(date));
    for (const name of ['설날', '추석', '대체공휴일(설날)']) {
      assert.equal(month.items.some(event => event.startDate === date && event.title === name), name === expected);
    }
  }
});

test('the Christmas substitute date uses the same name in monthly and poster calendars', () => {
  const source = structuredClone(project);
  source.book.calendarReference.years[2027].public_holiday.items.push({
    date: '2027-12-27', name: '대체공휴일(기독탄신일)', kind: 'substitute_holiday', isHoliday: true
  });
  source.book.events = [{ startDate: '2027-12-27', title: '대체공휴일(기독탄신일)', category: 'holiday' }];
  const sandbox = { project: source, window: { ACDLSharedMiniCalendar: calendar, ACDLSharedCalendarAnnotations: { lunarItemsForDate: () => [] } } };
  runInNewContext(studioFile('features/calendar-rendering.js'), sandbox);
  assert.equal(sandbox.calendarReferenceForDate('2027-12-27').holidays[0].name, '대체공휴일(성탄절)');
  assert.ok(sandbox.isPublicReferenceEvent(source.book.events[0]));
  assert.equal(calendar.holidayDisplayName('2027-02-09', '대체공휴일(설날)'), '대체공휴일(설날)');
  const annual = calendar.resolveAnnualCalendar({}, {}, { year: 2027, startMonth: 1 });
  const december = calendar.resolvePosterMonths(annual, {}, source).find(month => month.month === 12);
  assert.deepEqual(december.items.filter(event => event.startDate === '2027-12-27').map(event => event.title), ['대체공휴일(성탄절)']);
  assert.ok(december.holidayDates.includes('2027-12-27'));
});
