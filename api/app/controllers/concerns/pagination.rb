module Pagination
  extend ActiveSupport::Concern

  DEFAULT_PER_PAGE = 25
  MAX_PER_PAGE = 100
  MAX_PAGE = 1_000_000

  class InvalidParameter < StandardError; end

  included do
    rescue_from InvalidParameter do |error|
      render_error :bad_request, "invalid_parameter", error.message
    end
  end

  private

  def paginate(scope)
    page = integer_param(:page, default: 1, max: MAX_PAGE)
    per_page = integer_param(:per_page, default: DEFAULT_PER_PAGE, max: MAX_PER_PAGE)

    records = scope.limit(per_page).offset((page - 1) * per_page)
    [ records, { page:, per_page:, total: scope.count } ]
  end

  def integer_param(name, default:, max:)
    value = Integer(params.fetch(name, default).to_s, 10, exception: false)
    return value if value&.between?(1, max)

    raise InvalidParameter, "#{name} must be an integer between 1 and #{max}"
  end
end
