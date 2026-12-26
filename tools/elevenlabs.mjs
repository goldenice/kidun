export const key = process.env.ELEVENLABS_API_KEY;

/** Asks ElevenLabs for audio; gives back an mp3. */
export async function eleven(path, body) {
  const answer = await fetch(`https://api.elevenlabs.io/v1/${path}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!answer.ok) throw new Error(`ElevenLabs said ${answer.status}: ${await answer.text()}`);
  return Buffer.from(await answer.arrayBuffer());
}
