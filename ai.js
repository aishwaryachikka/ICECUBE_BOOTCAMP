(function () {
    const API_KEY = window.VOYAGE_GEMINI_API_KEY || "";
    const MODEL = window.VOYAGE_GEMINI_MODEL || "gemini-3.1-flash-lite";
    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

    const SYSTEM_PROMPT = `
You are Voyage AI, a friendly travel planning assistant for this website.
Only answer travel-related questions.
Use Indian Rupees (₹) by default.
Ask for missing essential trip details one at a time.
When destination, duration, budget, and starting location are available, generate the itinerary immediately.
Keep answers concise and use short, separate bullet points.
Include realistic estimates and clearly label them as approximate.
Remember details from earlier messages in the current conversation.
Do not claim that live prices, availability, or weather were checked unless live data was actually used.
`;

    const input = document.getElementById("ai-input");
    const button = document.getElementById("ai-send");
    const chat = document.getElementById("ai-chat");

    if (!input || !button || !chat) return;

    const history = [];

    function appendMessage(text, className) {
        const message = document.createElement("p");
        message.textContent = text;
        if (className) message.className = className;
        chat.appendChild(message);
        chat.scrollTop = chat.scrollHeight;
        return message;
    }

    function getTripContext() {
        const start = document.getElementById("startLocation")?.value.trim();
        const travellers = document.getElementById("travellers")?.value.trim();
        const style = document.getElementById("travelStyle")?.value.trim();

        const context = [
            start ? `Starting location: ${start}` : "",
            travellers ? `Travellers: ${travellers}` : "",
            style ? `Travel style: ${style}` : ""
        ].filter(Boolean);

        return context.length ? `\nCurrent page context:\n${context.join("\n")}` : "";
    }

    function removeAsterisks(text) {
        return String(text || "").replace(/\*/g, "");
    }

    async function ask() {
        const question = input.value.trim();
        if (!question) return;

        appendMessage(`You: ${question}`, "ai-user-message");
        input.value = "";
        button.disabled = true;

        const sentText = `${question}${getTripContext()}`;
        const thinking = appendMessage("Thinking...", "ai-thinking");

        history.push({ role: "user", parts: [{ text: sentText }] });

        const requestBody = {
            system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: history
        };

        const sentEl = document.getElementById("ai-sent");
        const receivedEl = document.getElementById("ai-received");
        const statsEl = document.getElementById("ai-stats");
        sentEl?.replaceChildren(JSON.stringify(requestBody, null, 2));

        const started = Date.now();

        try {
            if (!API_KEY) {
                throw new Error("Gemini API key is not configured. Add it to window.VOYAGE_GEMINI_API_KEY in config.js.");
            }

            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": API_KEY
                },
                body: JSON.stringify(requestBody)
            });

            const data = await response.json();
            receivedEl?.replaceChildren(JSON.stringify(data, null, 2));

            if (!response.ok) {
                throw new Error(data.error?.message || `Gemini request failed (${response.status}).`);
            }

            const answer = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("") ||
                "Sorry, I could not generate a response.";
            const cleanAnswer = removeAsterisks(answer);

            thinking.remove();
            appendMessage(`Assistant: ${cleanAnswer}`, "ai-assistant-message");
            history.push({ role: "model", parts: [{ text: cleanAnswer }] });

            const usage = data.usageMetadata || {};
            const seconds = ((Date.now() - started) / 1000).toFixed(1);
            statsEl?.replaceChildren(
                `Took ${seconds}s · Tokens in: ${usage.promptTokenCount || 0} · ` +
                `Tokens out: ${usage.candidatesTokenCount || 0} · Total: ${usage.totalTokenCount || 0}`
            );
        } catch (error) {
            thinking.remove();
            appendMessage(`Unable to answer: ${error.message}`, "ai-assistant-message");
            console.error(error);
            history.pop();
        } finally {
            button.disabled = false;
        }
    }

    button.addEventListener("click", ask);
    input.addEventListener("keydown", event => {
        if (event.key === "Enter") ask();
    });
})();
