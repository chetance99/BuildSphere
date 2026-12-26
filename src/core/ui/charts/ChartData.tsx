import type { ReactNode } from "react";

/** The chart's numbers as a table, for anyone who can't rely on colour or hover. */
export function ChartData({ columns, rows }: { columns: string[]; rows: ReactNode[][] }) {
  return (
    <details className="mt-2 text-xs">
      <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">
        View as table
      </summary>
      <div className="mt-2 max-h-56 overflow-auto rounded-md border">
        <table className="w-full tabular-nums">
          <thead className="bg-muted text-muted-foreground">
            <tr>
              {columns.map((column, index) => (
                <th
                  key={column}
                  scope="col"
                  className={`px-2 py-1.5 font-medium ${index ? "text-right" : "text-left"}`}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t">
                {row.map((cell, index) => (
                  <td key={index} className={`px-2 py-1 ${index ? "text-right" : "text-left"}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
