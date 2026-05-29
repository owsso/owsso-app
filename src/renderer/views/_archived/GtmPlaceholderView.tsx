type Props = {
  title: string
  description?: string
}

export function GtmPlaceholderView({ title, description }: Props) {
  return (
    <div className="h-full flex items-center justify-center p-8">
      <div className="text-center max-w-md">
        <h2 className="text-lg font-semibold text-primary-text mb-2">{title}</h2>
        <p className="text-sm text-muted">
          {description ?? 'This GTM view is not wired for Owsso OS yet.'}
        </p>
      </div>
    </div>
  )
}
