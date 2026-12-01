-- Cancelamento de um grupo de instância: o grupo continua na lista da gestão, como cancelado,
-- mas sai da agenda dos membros e não recebe mais inscrição nem escala.
ALTER TABLE "grupo_instancia" ADD COLUMN "cancelado_em" TIMESTAMPTZ(3);
