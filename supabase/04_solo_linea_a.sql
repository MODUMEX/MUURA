update public.parametros
set datos = jsonb_set(datos, '{lineas}', coalesce((
  select jsonb_agg(l) from jsonb_array_elements(datos -> 'lineas') l where l ->> 'linea' = 'A'
), '[]'::jsonb)), modificado = now()
where id = 1;

select datos -> 'lineas' as lineas from public.parametros;
