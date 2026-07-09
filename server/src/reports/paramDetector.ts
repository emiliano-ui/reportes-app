/**
 * Detecta los parametros de entrada de un script T-SQL: tokens @nombre que se usan
 * en la consulta pero que NO estan declarados como variable local (DECLARE @nombre ...)
 * dentro del mismo script. Esos son los que hay que pedirle al usuario antes de ejecutar.
 */
export function detectParams(sqlText: string): string[] {
  const withoutComments = stripComments(sqlText);

  const allRefs = new Set<string>();
  for (const match of withoutComments.matchAll(/@([A-Za-z_][A-Za-z0-9_]*)/g)) {
    allRefs.add(match[1]);
  }

  const declared = new Set<string>();
  for (const match of withoutComments.matchAll(/DECLARE\s+@([A-Za-z_][A-Za-z0-9_]*)/gi)) {
    declared.add(match[1]);
  }

  return [...allRefs].filter((name) => !declared.has(name)).sort((a, b) => a.localeCompare(b));
}

function stripComments(sqlText: string): string {
  // Elimina comentarios de linea (-- ...) y de bloque (/* ... */) para no confundir
  // referencias a @parametros mencionadas dentro de comentarios.
  return sqlText.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
}
