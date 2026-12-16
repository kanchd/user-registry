class ApplicationController < ActionController::API
  include Authentication
  include Authorization

  rescue_from ActionController::ParameterMissing do |error|
    render_error :bad_request, "parameter_missing", "#{error.param} is required"
  end

  rescue_from ActionDispatch::Http::Parameters::ParseError do
    render_error :bad_request, "malformed_json", "Request body is not valid JSON"
  end

  rescue_from ActiveRecord::RecordNotFound do |error|
    render_error :not_found, "not_found", "#{error.model} not found"
  end

  private

  def render_error(status, code, message, **extra)
    render json: { error: { code:, message:, **extra } }, status:
  end

  def render_validation_errors(record)
    render_error :unprocessable_content, "validation_failed", "Validation failed", fields: record.errors.to_hash
  end
end
