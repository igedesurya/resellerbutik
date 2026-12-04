/**
 * Runs a form's save once at a time: its submit buttons stay disabled until the request settles,
 * so a double tap on a slow connection cannot record a sale or payment twice.
 */
export async function guard(form, task) {
  if (!form || form.dataset.busy) return undefined
  form.dataset.busy = '1'
  const buttons = [...form.querySelectorAll('button[type="submit"], button:not([type])')]
  buttons.forEach((button) => { button.disabled = true })
  try {
    return await task()
  } finally {
    delete form.dataset.busy
    buttons.forEach((button) => { button.disabled = false })
  }
}
