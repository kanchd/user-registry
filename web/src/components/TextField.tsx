import { useId, type ComponentProps } from 'react'

interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  label: string
  errors?: string[]
}

export function TextField({ label, errors = [], ...inputProps }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const invalid = errors.length > 0

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={invalid} aria-describedby={invalid ? errorId : undefined} {...inputProps} />
      {invalid && (
        <p className="alert" id={errorId}>
          {errors.join(', ')}
        </p>
      )}
    </div>
  )
}
