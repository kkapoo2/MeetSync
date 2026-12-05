const baseUrl = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/$/, "");

export async function meetingRequest(
  path,
  {
    body,
    token,
    signal,
    method = body === undefined ? "GET" : "POST",
  } = {},
) {
  let response;

  try {
    response = await fetch(baseUrl + path, {
      method,
      headers: {
        ...(body === undefined
          ? {}
          : { "Content-Type": "application/json" }),
        ...(token
          ? { Authorization: `Bearer ${token}` }
          : {}),
      },
      body: body === undefined
        ? undefined
        : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new Error(
      "서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.",
    );
  }

  if (response.status === 204) return null;

  let data;

  try {
    data = await response.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    const responseError = new Error(
      "서버 응답을 처리하지 못했어요.",
    );

    responseError.status = response.status;
    throw responseError;
  }

  if (!response.ok) {
    const error = new Error(
      typeof data?.detail === "string"
        ? data.detail
        : response.status === 422
          ? "입력 정보를 다시 확인해 주세요."
          : "요청을 처리하지 못했어요.",
    );

    error.status = response.status;
    throw error;
  }

  return data;
}