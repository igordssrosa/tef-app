"use client";

/**
 * Último recurso: erro no próprio layout (menu, cabeçalho). Substitui a
 * página inteira, por isso precisa de <html> e <body> e não usa os
 * componentes do app.
 */
export default function ErroGeral({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "grid",
          placeItems: "center",
          minHeight: "100dvh",
          margin: 0,
          padding: 24,
          textAlign: "center",
          color: "#0b0e10",
          background: "#fafaf9",
        }}
      >
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.02em" }}>Algo deu errado</h1>
          <p style={{ color: "#555" }}>Confira a internet e tente de novo.</p>
          <button
            onClick={() => retry()}
            style={{
              marginTop: 12,
              padding: "12px 20px",
              border: 0,
              borderRadius: 10,
              background: "#1157af",
              color: "#fff",
              fontSize: 16,
            }}
          >
            Tentar de novo
          </button>
        </div>
      </body>
    </html>
  );
}
