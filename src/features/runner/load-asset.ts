/** Files for the sandbox. It has no network, so the page loads them and passes them inside. */
export async function loadAsset(url: URL): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url.pathname}: ${response.status}`);
  return response;
}
