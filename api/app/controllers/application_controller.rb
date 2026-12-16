class ApplicationController < ActionController::API
  include Authentication

  rescue_from ActionController::ParameterMissing do |error|
    render_error :bad_request, "parameter_missing", "#{error.param} is required"
  end

  rescue_from ActionDispatch::Http::Parameters::ParseError do
    render_error :bad_request, "malformed_json", "Request body is not valid JSON"
  end

  private

  def render_error(status, code, message)
    render json: { error: { code:, message: } }, status:
  end
end
