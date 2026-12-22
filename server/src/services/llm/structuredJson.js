function formatValidationIssues(error) {
  return error.issues
    .map((issue) => `${issue.path.join('.') || 'response'}: ${issue.message}`)
    .join('; ');
}

export async function generateValidatedJson({ callModel, prompt, schema }) {
  let feedback = '';

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const responseText = await callModel({
      prompt: feedback
        ? `${prompt}\n\nYour previous response did not pass validation: ${feedback}. Return corrected JSON only.`
        : prompt,
      schema,
    });

    let response;
    try {
      response = JSON.parse(responseText);
    } catch (error) {
      feedback = `invalid JSON (${error.message})`;
      continue;
    }

    const result = schema.safeParse(response);
    if (result.success) {
      return result.data;
    }

    feedback = formatValidationIssues(result.error);
  }

  throw new Error(`Gemini returned invalid JSON twice: ${feedback}`);
}
