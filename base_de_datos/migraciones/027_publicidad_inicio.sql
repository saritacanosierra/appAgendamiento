-- El anuncio puede salir en el inicio de la clienta, ademas del blog.

ALTER TABLE publicidad_blog
  ADD COLUMN en_inicio TINYINT(1) NOT NULL DEFAULT 0 AFTER activa;
