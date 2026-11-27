-- Chrome on Windows reports .zip files as application/x-zip-compressed; accept it alongside application/zip.
update storage.buckets
set allowed_mime_types = array_append(allowed_mime_types, 'application/x-zip-compressed')
where id in ('course-media', 'submissions') and not ('application/x-zip-compressed' = any (allowed_mime_types));
