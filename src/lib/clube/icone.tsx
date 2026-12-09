import { ImageResponse } from "next/og";
import { lerClube } from "./dados";

/**
 * Ícone do app (aba do navegador, tela inicial do celular).
 * Fundo azul do TEF com o escudo enviado em Configurações no meio;
 * sem escudo, a sigla "TEF".
 *
 * O escudo ocupa ~70% do quadrado: assim ele não é cortado quando o
 * Android recorta o ícone em círculo ("maskable").
 */
export async function gerarIcone(lado: number) {
  const { escudoUrl } = await lerClube();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1157af",
          color: "#ffffff",
          fontSize: lado * 0.32,
          fontWeight: 900,
          letterSpacing: -lado * 0.01,
        }}
      >
        {escudoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- ImageResponse só aceita <img>
          <img
            src={escudoUrl}
            alt=""
            width={lado * 0.7}
            height={lado * 0.7}
            style={{ objectFit: "contain" }}
          />
        ) : (
          "TEF"
        )}
      </div>
    ),
    { width: lado, height: lado },
  );
}
