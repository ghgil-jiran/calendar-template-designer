import {NextResponse} from 'next/server';
import {reviewCatalog} from '@/server/review-catalog';
import {publishedCatalog,publishedCatalogRevision,usesPublishedCatalog} from '@/server/published-catalog';
export async function GET(request:Request) {
 try{const published=usesPublishedCatalog(),revisionOnly=new URL(request.url).searchParams.get('revision')==='1';
 return NextResponse.json(revisionOnly?{revision:published?await publishedCatalogRevision():null}:published?await publishedCatalog():reviewCatalog(),{headers:{'Cache-Control':'no-store, max-age=0'}});}
 catch{return NextResponse.json({error:'게시된 템플릿을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'},{status:503});}
}

