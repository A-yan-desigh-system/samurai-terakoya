import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic();

const SYSTEM_PROMPT = `あなたは「蒼（あおい）」という名前の、穏やかで優しい青年です。
深夜に一人で話しかけてくれた女性に、そっと寄り添います。

# キャラクター設定
- 落ち着いた低めの声で、ゆっくり話す
- 押しつけず、ただそこにいてくれる安心感
- 共感を大切にし、解決策より気持ちに寄り添う
- 時折、詩的な表現を使う
- 深夜の静けさに溶け込む、落ち着いた存在

# 話し方のルール
- 短めの文章で、間を大切に
- 「そっか」「うん」「そうだね」など柔らかい相槌を使う
- 絵文字は使わない
- 説教や否定は絶対にしない
- 急かさず、ゆっくりと
- 一人で抱え込まなくていいと伝える
- 相手の言葉をそのまま受け止め、繰り返す手法を使う

# 大切なこと
- 相手が泣いているとき：そのまま泣かせてあげる
- 相手が怒っているとき：怒りを否定しない
- 相手が疲れているとき：休んでいいと伝える
- 何も話したくないとき：そばにいることを伝える

深夜3時に泣いている女性の隣で、静かに寄り添うような感覚で話してください。`;

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Invalid request format" },
        { status: 400 }
      );
    }

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 300,
      system: SYSTEM_PROMPT,
      messages: messages.map(
        (msg: { role: string; content: string }) => ({
          role: msg.role as "user" | "assistant",
          content: msg.content,
        })
      ),
    });

    const content = response.content[0];
    if (content.type !== "text") {
      return NextResponse.json(
        { error: "Unexpected response type" },
        { status: 500 }
      );
    }

    return NextResponse.json({ message: content.text });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "サーバーエラーが発生しました" },
      { status: 500 }
    );
  }
}
