# Helen / Oomi

Precios spot de la electricidad finlandesa para los contratos spot de Helen / Oomi: precio de la hora (o cuarto de hora) en curso, estadísticas del día y escenas que reaccionan a la electricidad barata o cara.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Helen / Oomi** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Los precios proceden de los datos públicos del mercado finlandés (Nord Pool day-ahead, vía porssisahko.net, IVA incluido). No hace falta cuenta ni clave de API, pero la integración necesita acceso a Internet (nube) y solo tiene sentido en Finlandia.

- **Margen del contrato (c/kWh)**: el margen de su contrato, sumado al precio de mercado (IVA incluido).
- **Precio barato hasta** / **Precio caro desde** (c/kWh): los umbrales de los tres niveles _barato_, _normal_ y _caro_.
- **Intervalo de actualización (s)**: frecuencia de lectura de los precios (mínimo un minuto).

El botón **Probar el servicio de precios** comprueba la conexión.

## Uso

En la pestaña Descubrimiento, añada el dispositivo **Helen / Oomi spot price**. Ofrece el precio actual, el precio medio, el más bajo y el más alto del día (c/kWh, margen incluido) y un indicador «precio barato ahora».

## Escenas y paneles

- **Disparador «Nivel de precio cambiado»**: se activa cuando el precio pasa a otro nivel. Filtre por el nuevo nivel; las variables son `level`, `previous_level` y `price`.
- **Acción «Actualizar los precios spot»**: vuelve a leer los precios ahora. Salidas: `price`, `level`, `next_price` (-1 si se desconoce).
- **Acción «Encontrar el periodo más barato»**: encuentra el tramo de N horas más barato entre los precios conocidos (los de mañana se publican por la tarde). Salidas: `found`, `is_now`, `start`, `end`, `average_price`. Útil para poner en marcha un lavavajillas o un calentador en el mejor momento.
- **Widget «Precios spot»**: curva de precios con la hora actual, precio actual y medio, nivel, siguiente tramo y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-helen-oomi/issues).
