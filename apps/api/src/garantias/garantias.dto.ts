import { IsEmail, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

const TEXTO = /^[^<>]*$/; // se muestran en el dashboard y en correos
const CODIGO = /^[A-Za-z0-9._/-]+$/;

export class CrearVentaDto {
  @IsString() @MinLength(5) @MaxLength(60) @Matches(CODIGO)
  numeroParte!: string;

  @IsString() @MinLength(4) @MaxLength(60) @Matches(CODIGO)
  numeroSerie!: string;

  @IsString() @MinLength(2) @MaxLength(160) @Matches(TEXTO)
  cliente!: string;

  @IsIn(['DNI', 'RUC', 'CE'])
  tipoDocumento!: 'DNI' | 'RUC' | 'CE';

  @IsString() @MinLength(8) @MaxLength(12) @Matches(/^[A-Za-z0-9]+$/)
  nroDocumento!: string;

  @IsEmail() @MaxLength(120)
  email!: string;

  @IsOptional() @IsString() @MaxLength(40) @Matches(TEXTO)
  comprobante?: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fechaVenta!: string;

  @IsInt() @Min(1) @Max(120)
  meses!: number;
}

export class ConsultaGarantiaDto {
  @IsString() @MinLength(4) @MaxLength(60) @Matches(CODIGO)
  numeroSerie!: string;

  @IsString() @MinLength(8) @MaxLength(12) @Matches(/^[A-Za-z0-9]+$/)
  documento!: string;
}
