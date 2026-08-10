import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      shop: "Portas Abertas Auto Center",
      address: "R. Higino Marques, 1510 - Jardim Maringa, Itapeva - SP",
      phone: "15 99615-0316",
      timestamp: new Date().toISOString()
    });
  });

  // AI Diagnostic endpoint with Gemini API
  app.post("/api/diagnose", async (req, res) => {
    try {
      const { symptom, vehicleModel, year } = req.body;

      if (!symptom || typeof symptom !== "string") {
        return res.status(400).json({ error: "Sintoma não informado" });
      }

      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        // Safe fallback response if API key is not set
        return res.json({
          isAiGenerated: false,
          summary: `Análise técnica preventiva para ${vehicleModel || "o seu veículo"}: ${symptom}`,
          probableCauses: [
            "Desgaste natural de componentes mecânicos",
            "Necessidade de inspeção em elevador automotivo",
            "Verificação de sensores ou fluido de trabalho"
          ],
          urgency: "media",
          urgencyText: "Recomendado agendar verificação nos próximos dias para evitar danos maiores.",
          recommendation: "Recomendamos agendar uma passagem no scanner ou verificação preventiva na Portas Abertas Auto Center em Itapeva - SP.",
          suggestedService: "Diagnóstico computadorizado com Scanner Multimarcas"
        });
      }

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Você é o mecânico chefe especialista da oficina "Portas Abertas Auto Center", localizada em Itapeva - SP.
O cliente informou o seguinte problema/sintoma no veículo:
Veículo: ${vehicleModel || "Não informado"} (${year || "Ano não informado"})
Sintoma relato: "${symptom}"

Forneça uma resposta técnica, amigável, transparente e focada em conversão.
Responda ESTRITAMENTE em formato JSON com as seguintes chaves:
{
  "summary": "Resumo de 1 frase explicando o sintoma em linguagem simples para o motorista",
  "probableCauses": ["Causa provável 1", "Causa provável 2", "Causa provável 3"],
  "urgency": "alta" ou "media" ou "baixa",
  "urgencyText": "Explicacao de 1 frase sobre o nivel de urgência de rodar com o carro assim",
  "recommendation": "Ação recomendada para o motorista fazer na oficina",
  "suggestedService": "Nome do serviço ideal na Portas Abertas Auto Center (ex: Diagnóstico & Injeção Eletrônica, Manutenção de Freios, Suspensão e Direção, Troca de Óleo, etc)"
}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const responseText = response.text || "{}";
      const parsed = JSON.parse(responseText);

      return res.json({
        isAiGenerated: true,
        ...parsed
      });
    } catch (err) {
      console.error("Erro na API de diagnóstico:", err);
      return res.json({
        isAiGenerated: false,
        summary: "Não foi possível gerar a análise por IA no momento, mas nossa equipe pode avaliar seu carro presencialmente.",
        probableCauses: [
          "Verificação de leitura no scanner multimarcas",
          "Análise visual em elevador mecânico",
          "Teste de rodagem e medição de componentes"
        ],
        urgency: "media",
        urgencyText: "Entre em contato conosco pelo WhatsApp para um diagnóstico presencial seguro.",
        recommendation: "Traga seu veículo até a Portas Abertas Auto Center na R. Higino Marques, 1510 - Itapeva - SP.",
        suggestedService: "Revisão Preventiva & Check-up"
      });
    }
  });

  // Vite middleware in development or static serving in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Portas Abertas Auto Center rodando na porta ${PORT}`);
  });
}

startServer();
