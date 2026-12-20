SELECT json_build_object(
 'functions', (SELECT coalesce(json_agg(def ORDER BY def), '[]'::json) FROM
   (SELECT pg_get_functiondef(p.oid) AS def FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.prokind IN ('f','p') AND NOT EXISTS
     (SELECT 1 FROM pg_depend d WHERE d.classid='pg_proc'::regclass AND d.objid=p.oid AND d.deptype='e')) q),
 'triggers', (SELECT coalesce(json_agg(def ORDER BY def), '[]'::json) FROM
   (SELECT pg_get_triggerdef(t.oid) AS def FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid
    WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal AND c.relname NOT IN ('_prisma_migrations','spatial_ref_sys')) q),
 'constraints', (SELECT coalesce(json_agg(def ORDER BY def), '[]'::json) FROM
   (SELECT c.relname||':'||k.conname||':'||pg_get_constraintdef(k.oid) AS def
    FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid
    WHERE c.relnamespace='public'::regnamespace AND c.relname NOT IN ('_prisma_migrations','spatial_ref_sys')) q),
 'indexes', (SELECT coalesce(json_agg(indexdef ORDER BY indexdef), '[]'::json) FROM pg_indexes
    WHERE schemaname='public' AND tablename NOT IN ('_prisma_migrations','spatial_ref_sys')),
 'requiredExtensions', (SELECT coalesce(json_agg(extname ORDER BY extname), '[]'::json) FROM pg_extension WHERE extname IN ('postgis','btree_gist'))
) AS objects;
