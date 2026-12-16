class AccessToken
  ALGORITHM = "HS256"
  ISSUER = "user-registry"
  AUDIENCE = "user-registry-api"
  LIFETIME = 1.hour

  class Invalid < StandardError; end

  class << self
    def issue(account)
      now = Time.current
      claims = {
        iss: ISSUER,
        aud: AUDIENCE,
        sub: account.id.to_s,
        iat: now.to_i,
        exp: (now + LIFETIME).to_i
      }

      JWT.encode(claims, signing_key, ALGORITHM)
    end

    def account_id(token)
      claims, = JWT.decode(
        token, signing_key, true,
        algorithm: ALGORITHM,
        iss: ISSUER, verify_iss: true,
        aud: AUDIENCE, verify_aud: true,
        required_claims: %w[sub exp]
      )

      claims["sub"]
    rescue JWT::DecodeError => e
      raise Invalid, e.message
    end

    private

    def signing_key
      Rails.application.key_generator.generate_key("access_token", 32)
    end
  end
end
