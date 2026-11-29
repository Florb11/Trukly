-- Aplicar ANTES de publicar el backend que permite eliminar y restaurar avisos.
-- La columna es compatible con la versión anterior y no borra registros.
-- Se busca el nombre real de la tabla para respetar mayúsculas en MySQL/Linux.
SET @trukly_notificaciones_tabla = (
  SELECT TABLE_NAME FROM information_schema.TABLES
  WHERE TABLE_SCHEMA = DATABASE() AND LOWER(TABLE_NAME) = 'notificacion' LIMIT 1
);
SET @trukly_notificaciones_sql = IF(
  EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @trukly_notificaciones_tabla
      AND COLUMN_NAME = 'eliminada_en'
  ),
  'SELECT ''La columna eliminada_en ya existe'' AS resultado',
  CONCAT('ALTER TABLE `', @trukly_notificaciones_tabla, '` ADD COLUMN eliminada_en DATETIME NULL DEFAULT NULL')
);
PREPARE trukly_notificaciones_migracion FROM @trukly_notificaciones_sql;
EXECUTE trukly_notificaciones_migracion;
DEALLOCATE PREPARE trukly_notificaciones_migracion;
