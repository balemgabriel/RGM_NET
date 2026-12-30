export interface Faction {
  id: string;
  nome: string;
  sigla: string;
  corHex: string;
  descricao: string;
}

export interface LoreEntry {
  id: string;
  titulo: string;
  categoria: "REGIAO" | "CORP" | "RUA" | "EVENTO";
  texto: string;
}
