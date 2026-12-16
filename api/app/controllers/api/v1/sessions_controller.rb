module Api
  module V1
    class SessionsController < ApplicationController
      RATE_LIMIT_WINDOW = 3.minutes

      allow_unauthenticated_access
      rate_limit to: 10, within: RATE_LIMIT_WINDOW, with: :render_rate_limited

      def create
        email, password = params.expect(:email, :password).map(&:to_s)

        if (account = authenticate(email, password))
          response.headers["Cache-Control"] = "no-store"
          render json: session_json(account), status: :created
        else
          render_unauthorized "invalid_credentials", "Email or password is incorrect"
        end
      end

      private

      def authenticate(email, password)
        # bcrypt raises on null bytes
        Account.authenticate_by(email:, password:) unless password.include?("\0")
      end

      def session_json(account)
        {
          access_token: AccessToken.issue(account),
          token_type: "Bearer",
          expires_in: AccessToken::LIFETIME.to_i,
          account: { email: account.email, role: account.role }
        }
      end

      def render_rate_limited
        response.headers["Retry-After"] = RATE_LIMIT_WINDOW.to_i.to_s
        render_error :too_many_requests, "rate_limited", "Too many login attempts. Try again later."
      end
    end
  end
end
