export function chooseCompany(signal: AbortSignal): Promise<string> {
  const boot = document.getElementById('boot')!
  const form = document.querySelector<HTMLFormElement>('#founding')!
  const input = form.querySelector('input')!
  const button = form.querySelector('button')!
  const hint = document.getElementById('company-hint')!
  const limit = 16

  function validate(): string {
    const name = input.value.trim()
    const length = Array.from(name).length
    const blank = !/[^\s\p{Default_Ignorable_Code_Point}]/u.test(name)
    const invalid = length > limit || (blank && input.value.length > 0)
    hint.textContent = blank
      ? invalid
        ? '请输入有效的公司名称'
        : `最多 ${limit} 个字符`
      : `${length} / ${limit}`
    input.setAttribute('aria-invalid', String(invalid))
    button.disabled = blank || invalid
    return name
  }

  boot.classList.add('headquarters')
  form.hidden = false
  input.value = ''
  validate()
  if (matchMedia('(pointer: fine)').matches) input.focus()
  input.addEventListener('input', validate, { signal })

  return new Promise((resolve) => {
    form.addEventListener(
      'submit',
      (event) => {
        event.preventDefault()
        const name = validate()
        if (button.disabled || form.hidden) return
        form.hidden = true
        boot.querySelector('small')!.textContent = '中关谷'
        boot.querySelector('h1')!.textContent = `中关谷欢迎你，${name}总裁`
        resolve(name)
      },
      { signal },
    )
  })
}
