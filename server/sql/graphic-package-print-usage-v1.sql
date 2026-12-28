-- Read-only, server-only lookup. No stored template, asset or print original is modified.
-- Equivalent to packagePrintReferences in server/graphic-package-usage.js.
CREATE FUNCTION public.graphic_package_print_usage_v1(target_package_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
WITH target AS (
 SELECT target_package_id::text AS id, to_jsonb(target_package_id::text) AS val
), candidates AS MATERIALIZED (
 SELECT v.id AS version_id,v.template_id,false AS draft,
        v.project_data#>'{template,masterElements}' AS masters,
        v.project_data#>'{book,elementsByPage}' AS elements
 FROM public.template_versions v CROSS JOIN target t
 WHERE v.project_data#>>'{template,settings,graphicPackage,id}'=t.id
 OR (v.project_data#>'{template,masterElements}')::text LIKE '%'||t.id||'%'
 OR (v.project_data#>'{book,elementsByPage}')::text LIKE '%'||t.id||'%'
 UNION ALL
 SELECT NULL::uuid,d.template_id,true,
        d.project_data#>'{template,masterElements}',d.project_data#>'{book,elementsByPage}'
 FROM public.template_drafts d CROSS JOIN target t
 WHERE d.project_data#>>'{template,settings,graphicPackage,id}'=t.id
 OR (d.project_data#>'{template,masterElements}')::text LIKE '%'||t.id||'%'
 OR (d.project_data#>'{book,elementsByPage}')::text LIKE '%'||t.id||'%'
), matches AS (
 SELECT c.template_id, c.draft OR c.version_id=p.latest_version_id AS current,
        p.name,p.state
 FROM candidates c JOIN public.template_projects p ON p.id=c.template_id
 CROSS JOIN target t
 WHERE EXISTS (
  SELECT 1
  FROM jsonb_path_query(
   jsonb_build_array(c.masters,c.elements),
   'lax $.** ? (@.type() == "object" && (@.packageId == $id || @.graphicSource.packageId == $id || @.pdfSource.packageId == $id || @.graphicSource.pdfSource.packageId == $id))',
   jsonb_build_object('id',t.id)
  ) AS n(obj)
  CROSS JOIN LATERAL (
   SELECT n.obj->'graphicSource' AS g, n.obj->'pdfSource' AS direct_pdf
  ) a
  CROSS JOIN LATERAL (
   SELECT a.g->'pdfSource' AS gp,
     coalesce(a.g->'pdfSource' NOT IN ('null'::jsonb,'false'::jsonb,'0'::jsonb,'""'::jsonb),false) AS gp_truthy
  ) b
  WHERE
   -- Original PDF selected by graphicSource, with the original JS fallback.
   (jsonb_typeof(a.g)='object' AND b.gp_truthy AND
    CASE WHEN coalesce(b.gp->'packageId' NOT IN ('null'::jsonb,'false'::jsonb,'0'::jsonb,'""'::jsonb),false)
         THEN b.gp->'packageId' ELSE a.g->'packageId' END=t.val)
   -- Unresolved legacy image background, not an independent image source.
   OR (jsonb_typeof(a.g)='object' AND NOT b.gp_truthy AND a.g->'packageId'=t.val
     AND NOT EXISTS (
       SELECT 1 FROM unnest(ARRAY[a.g->'originalAssetId',n.obj->'assetId',n.obj->'assetRef',n.obj->'src',n.obj#>'{image,assetId}',n.obj#>'{image,assetRef}',n.obj#>'{image,src}']) s(value)
       WHERE jsonb_typeof(s.value)='string' AND s.value<>'""'::jsonb
     ))
   -- Legacy direct source and explicit immutable PDF source.
   OR (jsonb_typeof(a.direct_pdf) IN ('object','array') AND
     CASE WHEN coalesce(a.direct_pdf->'packageId' NOT IN ('null'::jsonb,'false'::jsonb,'0'::jsonb,'""'::jsonb),false)
          THEN a.direct_pdf->'packageId' ELSE n.obj->'packageId' END=t.val)
   OR (n.obj->'schemaVersion'='"graphic-pdf-source.v1"'::jsonb AND n.obj->'packageId'=t.val)
 )
), grouped AS (
 SELECT template_id,name,state,bool_or(coalesce(current,false)) AS current,
        bool_or(NOT coalesce(current,false)) AS history
 FROM matches GROUP BY template_id,name,state
)
SELECT jsonb_build_object(
 'contract','graphic-package-print-usage.v1',
 'packageId',target_package_id,
 'verified',NOT EXISTS(SELECT 1 FROM candidates c LEFT JOIN public.template_projects p ON p.id=c.template_id WHERE p.id IS NULL),
 'templates',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',template_id,'name',name,'state',state) ORDER BY name,template_id) FROM grouped WHERE current),'[]'::jsonb),
 'historyTemplates',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',template_id,'name',name,'state',state) ORDER BY name,template_id) FROM grouped WHERE history),'[]'::jsonb)
);
$function$;
REVOKE ALL ON FUNCTION public.graphic_package_print_usage_v1(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.graphic_package_print_usage_v1(uuid) TO service_role;
