module Authentication
  extend ActiveSupport::Concern

  included do
    before_action :authenticate
  end

  class_methods do
    def allow_unauthenticated_access(**options)
      skip_before_action :authenticate, **options
    end
  end

  private

  attr_reader :current_account

  def authenticate
    @current_account = Account.find_by(id: AccessToken.account_id(bearer_token))

    render_invalid_token unless current_account
  rescue AccessToken::Invalid
    render_invalid_token
  end

  def bearer_token
    request.authorization.to_s[/\ABearer (.+)\z/i, 1]
  end

  def render_invalid_token
    render_unauthorized "invalid_token", "A valid access token is required"
  end

  def render_unauthorized(code, message)
    response.headers["WWW-Authenticate"] = "Bearer"
    render_error :unauthorized, code, message
  end
end
