# Las distancias se calculan sobre geography, no sobre geometry

Todas las ubicaciones se guardan como geography(Point, 4326) con índice GiST. Con geometry en 4326, ST_DWithin mide en grados y no en metros, así que los 50 m de la agrupación y los radios de alerta quedarían mal calculados sin dar ningún error. No cambiar el tipo aunque geometry parezca más simple.
