export type SchoolField = {
  key: string;
  binding?: string;
  label: string;
  group: 'basic' | 'contact' | 'symbol';
  required: boolean;
  allowHide: boolean;
  maxLength: number;
  hint?: string;
};
export type TemplateAudience = 'school' | 'business' | 'personal';
export type TemplateCard = {
  audience?: TemplateAudience;
  calendarKind?: 'desk' | 'poster';
  majorPages?: number[];
  id: string;
  version: number;
  name: string;
  description: string;
  note: string;
  previewKind: 'reference' | 'shared-example' | 'published' | 'imported';
  sourceUrl?: string;
  photoSlots?: PhotoSlot[];
  coverUrl: string | null;
  representativePages: number[];
  pageCount: number;
  widthMm: number;
  heightMm: number;
  period: string;
  pages: {number: number; label: string; imageUrl: string | null; largeImageUrl?: string | null}[];
  composition: {label: string; count: number}[];
  fields: SchoolField[];
  photoGuide: string;
};
export type CatalogResponse = {
  mode: 'review' | 'published';
  revision?: string;
  notice: string;
  templates: TemplateCard[];
  paperPairs?: [TemplateCard, TemplateCard][];
};
// Input values and explicit visibility are distinct. Neither is a rendered page.
export type ScheduleCategory = {id:string;name:string;color:string;priority?:number;calendarDisplay?:string;dateColor?:string};
export type SchoolInput = {scheduleCategoryDateColors?:Record<string,string|null>;values: Record<string, string>; hidden: string[]; cleared?:string[]; omitEmptyContacts?: boolean; calendarDisplay?: {includeHolidays:boolean;includeAnniversaries:boolean;includeSolarTerms:boolean;includeLunar:boolean;hideKoreanSubstituteHolidays?:boolean}};
export type PeriodDisplay = {excludeSaturday?:boolean;excludeSunday?:boolean;excludeHolidays?:boolean;deferSaturdayLabel?:boolean;labelAlign?:'left'|'center'|'right'};
export type HolidayLabelMode = 'all'|'first'|'none';
export type ScheduleEvent = {id:string; title:string; startDate:string; endDate:string; category?:string; holidayOverrideName?:string|null; holidayLabelMode?:HolidayLabelMode; dateColorOverride?:string|null; periodDisplay?:PeriodDisplay};
export type ScheduleExtraction = {events:ScheduleEvent[]; warnings:string[]; sourceName:string; totalLines:number;method?:'shared-ai'|'basic';engineVersion?:string};
export type PhotoInputMode='collect'|'assign';
export type PhotoSlot = {id:string;pageId:string;pageIds?:string[];pageLabel:string;elementId:string;scope:'page'|'master'|'school';masterId?:string;label:string;binding?:string;required:boolean;widthMm:number;heightMm:number};
export type PhotoAssignment = {photoId:string;url:string};

export type PhotoCategory='school'|'monthly'|'both';
export type PhotoSelections=Record<string,PhotoAssignment|null>;


