/**
 * Zen AI Video Studio — Cloudflare Worker inference gateway.
 * Free shared Hugging Face Spaces: LTX Video (text-to-video) and Wan 2.2 (image-to-video).
 * Shared demo GPUs can queue, pause, or change without notice; this is a best-effort free backend.
 */
const ALLOWED_ORIGINS = ["https://sergeylobov1979-bit.github.io"];
const T2V = "https://lightricks-ltx-video-distilled.hf.space";
const I2V = "https://cbensimon-wan2-2-fp8da-aoti-preview2.hf.space";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return cors(new Response(null, {status:204}), origin);
    }
    if (request.method === "GET" && url.pathname === "/health") {
      return cors(json({ok:true, textToVideo:"LTX Video", imageToVideo:"Wan 2.2"}), origin);
    }
    try {
      if (request.method === "POST" && url.pathname === "/generate/text") {
        const body = await request.json();
        const prompt = String(body.prompt || "").trim();
        if (!prompt) return cors(json({error:"Введите описание видео."},400), origin);
        const ratio = String(body.ratio || "16:9");
        const width = ratio === "9:16" ? 512 : 704;
        const height = ratio === "9:16" ? 896 : 400;
        const seconds = Math.min(8.5, Math.max(0.3, Number(body.durationSeconds || 4)));
        const data = [
          prompt,
          "worst quality, blurry, distorted, watermark, text, logo",
          "", "", height, width, "text-to-video", seconds, 9,
          Math.floor(Math.random()*4294967295), true, 1, true
        ];
        return cors(await submitAndStream(T2V, "text_to_video", data), origin);
      }
      if (request.method === "POST" && url.pathname === "/generate/image") {
        const form = await request.formData();
        const image = form.get("image");
        const prompt = String(form.get("prompt") || "").trim();
        const params = JSON.parse(String(form.get("params") || "{}"));
        if (!(image instanceof File)) return cors(json({error:"Не выбрано изображение."},400), origin);
        if (image.size > 8*1024*1024) return cors(json({error:"Размер изображения должен быть до 8 МБ."},413), origin);
        if (!prompt) return cors(json({error:"Введите описание движения."},400), origin);
        const fd = new FormData();
        fd.append("files", image, image.name || "input.png");
        const upload = await fetch(I2V + "/gradio_api/upload", {method:"POST", body:fd});
        if (!upload.ok) throw new Error("Сервис не принял изображение (HTTP " + upload.status + ").");
        const paths = await upload.json();
        if (!Array.isArray(paths) || !paths[0]) throw new Error("Не удалось загрузить изображение в модель.");
        const imagePath = paths[0];
        const imageRef = {path:imagePath,url:I2V+"/gradio_api/file="+imagePath,orig_name:image.name||"input.png",size:null,mime_type:image.type||null,meta:{_type:"gradio.FileData"}};
        const duration = Math.min(4.5, Math.max(0.5, Number(params.durationSeconds || 3.5)));
        const data = [
          imageRef, null, prompt, 6,
          "overexposed, blurry, low quality, text, subtitles, watermark, flicker, jitter, unstable background",
          duration, 1, 1, Math.floor(Math.random()*2147483647), true,
          6, "UniPCMultistep", 3.0, 16, false, true
        ];
        return cors(await submitAndStream(I2V, "generate_video", data), origin);
      }
      return cors(json({error:"Маршрут не найден."},404), origin);
    } catch (e) {
      return cors(json({error:e instanceof Error ? e.message : String(e)},500), origin);
    }
  }
};

async function submitAndStream(base, fn, data) {
  const submitted = await fetch(base + "/gradio_api/call/" + fn, {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({data})
  });
  if (!submitted.ok) throw new Error("Модель временно недоступна (HTTP " + submitted.status + "). Попробуйте позже.");
  const result = await submitted.json();
  if (!result.event_id) throw new Error("Модель не вернула номер задачи.");
  const stream = await fetch(base + "/gradio_api/call/" + fn + "/" + result.event_id, {
    headers:{Accept:"text/event-stream"}
  });
  if (!stream.ok || !stream.body) throw new Error("Не удалось получить поток результата (HTTP " + stream.status + ").");
  return new Response(stream.body,{status:200,headers:{"Content-Type":"text/event-stream; charset=utf-8","Cache-Control":"no-cache, no-transform","X-Accel-Buffering":"no"}});
}
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json"}});}
function cors(response,origin){
  const h=new Headers(response.headers);
  if(ALLOWED_ORIGINS.includes(origin)){h.set("Access-Control-Allow-Origin",origin);h.set("Vary","Origin");}
  h.set("Access-Control-Allow-Methods","GET, POST, OPTIONS");
  h.set("Access-Control-Allow-Headers","Content-Type");
  h.set("Access-Control-Max-Age","86400");
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers:h});
}
